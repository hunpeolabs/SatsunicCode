import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long[]a=arr(d.get("heights"));Deque<long[]>s=new ArrayDeque<>();long best=0;for(int i=0;i<=a.length;i++){long h=i==a.length?0:a[i];int start=i;while(!s.isEmpty()&&s.peek()[0]>h){long[]p=s.pop();best=Math.max(best,p[0]*(i-p[1]));start=(int)p[1];}if(h>0&&(s.isEmpty()||s.peek()[0]<h))s.push(new long[]{h,start});}return best;
    }
}
