import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static class Node { int id; long v; Node next; Node(int id,long v){this.id=id;this.v=v;} }
static Node[] nodes(Object raw){long[]a=arr(raw);Node[]n=new Node[a.length];for(int i=0;i<a.length;i++){n[i]=new Node(i,a[i]);if(i>0)n[i-1].next=n[i];}return n;}
static Node chain(Object raw){Node[]a=nodes(raw);return a.length==0?null:a[0];}
static List<Object> walk(Node h,boolean ids){List<Object>r=new ArrayList<>();for(;h!=null;h=h.next)r.add(ids?(long)h.id:h.v);return r;}
static Node reverse(Node h){Node p=null;while(h!=null){Node n=h.next;h.next=p;p=h;h=n;}return p;}
static Node merge(Node a,Node b){Node d=new Node(-1,0),t=d;while(a!=null&&b!=null){if(a.v<=b.v){t.next=a;a=a.next;}else{t.next=b;b=b.next;}t=t.next;}t.next=a!=null?a:b;return d.next;}
static Node sort(Node h){if(h==null||h.next==null)return h;Node s=h,f=h.next;while(f!=null&&f.next!=null){s=s.next;f=f.next.next;}Node r=s.next;s.next=null;return merge(sort(h),sort(r));}

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
Node h=chain(d.get("values"));int n=0;for(Node t=h;t!=null;t=t.next)n++;int k=(int)num(d.get("parts")),base=n/k,extra=n%k;List<Object>out=new ArrayList<>();for(int i=0;i<k;i++){int size=base+(i<extra?1:0);Node start=h;if(size>0){for(int j=1;j<size;j++)h=h.next;Node next=h.next;h.next=null;h=next;out.add(walk(start,true));}else out.add(new ArrayList<>());}return out;
    }
}
