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
long[] a=arr(d.get("digits"));String k=str(d.get("k"));int i=a.length-1,j=k.length()-1,carry=0;List<Object> out=new ArrayList<>();while(i>=0||j>=0||carry>0){int sum=(i>=0?(int)a[i--]:0)+(j>=0?k.charAt(j--)-'0':0)+carry;out.add(sum%10);carry=sum/10;}Collections.reverse(out);return out;
    }
}
