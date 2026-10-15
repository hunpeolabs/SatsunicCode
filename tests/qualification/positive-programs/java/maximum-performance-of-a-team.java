import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static long score(long[] a,long[] b,int k,boolean atMost){Integer[] order=new Integer[a.length];for(int i=0;i<a.length;i++)order[i]=i;Arrays.sort(order,(i,j)->Long.compare(b[j],b[i]));PriorityQueue<Long> q=new PriorityQueue<>();long sum=0,best=0;for(int i:order){q.add(a[i]);sum+=a[i];if(q.size()>k)sum-=q.remove();if(atMost||q.size()==k)best=Math.max(best,sum*b[i]);}return best;}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
return score(arr(d.get("speeds")),arr(d.get("efficiencies")),(int)num(d.get("k")),true)%1000000007L;
    }
}
