import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static PriorityQueue<int[]> letters(){return new PriorityQueue<>((a,b)->a[1]==b[1]?Integer.compare(a[0],b[0]):Integer.compare(b[1],a[1]));}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
PriorityQueue<int[]> q=letters();for(char c:new char[]{'a','b','c'}){int n=(int)num(d.get(String.valueOf(c)));if(n>0)q.add(new int[]{c,n});}StringBuilder s=new StringBuilder();while(!q.isEmpty()){int[] a=q.remove();int n=s.length();if(n>=2&&s.charAt(n-1)==a[0]&&s.charAt(n-2)==a[0]){if(q.isEmpty())break;int[] b=q.remove();s.append((char)b[0]);if(--b[1]>0)q.add(b);q.add(a);}else{s.append((char)a[0]);if(--a[1]>0)q.add(a);}}return s.toString();
    }
}
